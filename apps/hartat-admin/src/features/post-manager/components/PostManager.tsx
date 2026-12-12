import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { PlusIcon, StarIcon } from "@phosphor-icons/react"
import Searchbar from "@/components/Searchbar"
import Pagination from "@/components/Pagination"
import LoadingSpinner from "@/components/LoadingSpinner"
import type { Post } from "@hartat/types/posts"
import type { Category } from "@hartat/types/categories"
import { fetchCategories } from "@/features/category-manager/utils/categories/fetch"
import PostList from "./PostList"
import PostOrderSelect from "./PostOrderSelect"
import PostCategoryFilter from "./PostCategoryFilter"
import type { SortOrder } from "../types/posts"
import { fetchPosts } from "../utils/posts"

function PostManager() {
    const [isLoading, setIsLoading] = useState(false)
    const [posts, setPosts] = useState<Post[]>([])
    const [categories, setCategories] = useState<Category[]>([])

    // Filters and pagination
    const [search, setSearch] = useState("")
    const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined)
    const [highlightedFilter, setHighlightedFilter] = useState<boolean | undefined>(undefined)
    const [sortOrder, setSortOrder] = useState<SortOrder>({ sort: "date", order: "desc" })
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)

    // Forced reload trigger
    const [forceReload, setForceReload] = useState(0)

    // Load categories once
    useEffect(() => {
        const loadCategories = async () => {
            try {
                const cats = await fetchCategories()
                setCategories(cats)
            } catch (err) {
                console.error("Erro ao carregar categorias:", err)
            }
        }
        loadCategories()
    }, [])

    // Handlers that reset page to 1
    const handleSearch = (newSearch: React.SetStateAction<string>) => {
        setSearch(newSearch)
        setPage(1)
    }

    const handleCategoryChange = (catId?: number) => {
        setSelectedCategory(catId)
        setPage(1)
    }

    const handleSortOrderChange: React.Dispatch<React.SetStateAction<SortOrder>> = (action) => {
        setSortOrder(action)
        setPage(1)
    }

    // Fetch posts
    useEffect(() => {
        let cancelled = false
        const loadPosts = async () => {
            setIsLoading(true)
            try {
                const { posts, pagination } = await fetchPosts({
                    search,
                    categoryId: selectedCategory,
                    isHighlighted: highlightedFilter,
                    sort: sortOrder.sort,
                    order: sortOrder.order,
                    page,
                    limit: 10
                })
                if (cancelled) return
                const nextTotalPages = pagination.totalPages || 1
                if (page > nextTotalPages) {
                    setPage(nextTotalPages)
                    return
                }
                setPosts(posts)
                setTotalPages(nextTotalPages)
            } catch (err: unknown) {
                if (cancelled) return
                console.error(err)
                const message = err instanceof Error ? err.message : "Erro ao carregar postagens"
                window.alert(message)
            } finally {
                if (!cancelled) {
                    setIsLoading(false)
                }
            }
        }

        loadPosts()

        return () => {
            cancelled = true
        }
    }, [search, selectedCategory, highlightedFilter, sortOrder, page, forceReload])

    return (
        <>
            {isLoading && <LoadingSpinner />}

            <h1 className="text-2xl font-bold">Minhas Postagens</h1>

            <div className="flex gap-3 flex-wrap items-center">
                <Searchbar onSearch={handleSearch} />

                <Link
                    to="/posts/new"
                    className="flex w-fit gap-2 px-4 py-2 items-center rounded-full text-white bg-blue-600 hover:bg-blue-700 cursor-pointer shrink-0"
                >
                    Nova Postagem <PlusIcon className="text-xl" />
                </Link>
            </div>

            <div className="flex flex-col gap-2.5 sm:gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <div className="flex-1 md:flex-initial min-w-0">
                        <PostCategoryFilter
                            categories={categories}
                            selectedCategory={selectedCategory}
                            onChange={handleCategoryChange}
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setHighlightedFilter((prev) => (prev ? undefined : true))
                            setPage(1)
                        }}
                        className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border text-sm font-medium cursor-pointer transition-colors shrink-0 ${
                            highlightedFilter
                                ? "bg-amber-100 border-amber-300 text-amber-800"
                                : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                        }`}
                        title={highlightedFilter ? "Mostrando apenas destaques" : "Filtrar por postagens em destaque"}
                    >
                        <StarIcon
                            weight={highlightedFilter ? "fill" : "regular"}
                            className={highlightedFilter ? "text-amber-500 text-base" : "text-gray-500 text-base"}
                        />
                        Destaques
                    </button>
                </div>

                <div className="w-full md:w-auto md:ml-auto">
                    <PostOrderSelect value={sortOrder} onChange={handleSortOrderChange} />
                </div>
            </div>

            <PostList
                posts={posts}
                onDeleted={() => setForceReload((prev) => prev + 1)}
                setIsLoading={setIsLoading}
            />

            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
    )
}

export default PostManager
